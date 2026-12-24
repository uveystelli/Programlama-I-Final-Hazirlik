#include <iostream>
using namespace std;

int topla(int a, int b)
{
    int sonuc = a + b;
    return sonuc;
}

int main()
{
    int toplam = topla(7, 5);
    cout << toplam << endl;
    return 0;
}
