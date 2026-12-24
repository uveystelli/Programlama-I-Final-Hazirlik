#include <iostream>
using namespace std;

int main()
{
    int s = 0;
    for (int i = 1; i <= 5; i++)
    {
        if (i == 3)
        {
            continue;
        }
        s += i;
    }
    cout << s;
    return 0;
}
