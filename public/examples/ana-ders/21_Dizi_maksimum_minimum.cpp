#include <iostream>
using namespace std;

int main()
{
    int d[4] = {-12, -5, -30, -8};
    int enBuyuk = d[0];
    int enKucuk = d[0];
    for (int i = 1; i < 4; i++)
    {
        if (d[i] > enBuyuk)
        {
            enBuyuk = d[i];
        }
        if (d[i] < enKucuk)
        {
            enKucuk = d[i];
        }
    }
    cout << enBuyuk << " " << enKucuk
        << endl;
    for (int i = 3; i >= 0; i--)
    {
        cout << d[i] << " ";
    }
    return 0;
}
